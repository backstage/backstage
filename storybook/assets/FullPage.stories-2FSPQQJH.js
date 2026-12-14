import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-D67aw3Li.js";import{T as y}from"./TestRouter-B2Yt4JwH.js";import{P as l}from"./PluginHeader-D0gHedk7.js";import{C as p}from"./Container-1VnJlGlZ.js";import{T as t}from"./Text-wnCBhA2y.js";import{B as j}from"./BUIProvider-B-mcGw7P.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BtXVHX1Z.js";import"./index-Bc2jwloZ.js";import"./utils-DRb9aJws.js";import"./useObjectRef-e7rBfUPJ.js";import"./useCollection-Wu46Q6hD.js";import"./useFocusRing-BMSgxXCE.js";import"./Hidden-BjsKWBoL.js";import"./keyboard-CXx2KJ4q.js";import"./getMetaValue-Dx0ybEQ7.js";import"./FocusScope-BenpzrF6.js";import"./useEvent-6Sqq1tOg.js";import"./I18nProvider-DlK0tiUW.js";import"./usePress-BZW3N-l3.js";import"./textSelection-CW86P7W5.js";import"./useControlledState-BNnTBjpA.js";import"./Link-DZ5wV5oU.js";import"./useLink-DIXqYoXY.js";import"./useHover-DovdLoWK.js";import"./useLocalizedStringFormatter-DhfF7mQc.js";import"./Button-BsVE6sId.js";import"./Label-BtNbF6bG.js";import"./useLabel-D_59008U.js";import"./useLabels-DEnQVAHq.js";import"./number-avcteVDp.js";import"./useButton-rI54whem.js";import"./Menu-BNsWn3XK.js";import"./Autocomplete-Bm5AVa-9.js";import"./useLoadMoreSentinel-DKI0MQEN.js";import"./Input-Zr89ATx2.js";import"./ListBox-XHXG9ujw.js";import"./SelectionIndicator-tGxpkciw.js";import"./Text-LbNH5eUg.js";import"./useListState-BbIggifK.js";import"./Dialog-CK3Tv9KJ.js";import"./Heading-DkBbtykE.js";import"./useOverlayTriggerState-CdMOrDkW.js";import"./VisuallyHidden-CMgQJKix.js";import"./animation-D5KMiVyx.js";import"./SearchField-BLTo2muQ.js";import"./FieldError-CfrQPz9t.js";import"./Form-BBrRao7x.js";import"./useFormValidation-CgJBA2ru.js";import"./useTextField-CepjMLxZ.js";import"./useField-B9NZ-Opq.js";import"./useFormReset-Dyi0yCq-.js";import"./Virtualizer-CcjH4vmw.js";import"./useFilter-Ddh011Ek.js";import"./getNodeText-crr3mIz8.js";import"./BUIRoutingProvider-_r07RzAP.js";import"./Link-CuaK4G7_.js";import"./Tooltip-xYzZAfiK.js";import"./useTooltipTriggerState-CZGdV1pv.js";import"./VisuallyHidden-Dnvv3OXQ.js";import"./Tabs-DbSGsCs5.js";import"./useHasTabbableChild-DxnCWoQv.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
