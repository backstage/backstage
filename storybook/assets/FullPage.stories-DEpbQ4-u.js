import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-C4wVI7WI.js";import{T as y}from"./TestRouter-C84OFAAv.js";import{P as l}from"./PluginHeader-BXhQ7lo-.js";import{C as p}from"./Container-BQNAeU0X.js";import{T as t}from"./Text-Bx7ds1xp.js";import{B as j}from"./BUIProvider-DY-wFgik.js";import"./preload-helper-PPVm8Dsz.js";import"./index-B1HG6wYE.js";import"./index-DNYkB6fS.js";import"./utils-ewblzD25.js";import"./useObjectRef-uwqfHyYc.js";import"./useCollection-DAncSPmk.js";import"./CollectionBuilder-WGPjDjFN.js";import"./filterDOMProps-QGhhLGBE.js";import"./openLink-DZkKvTMJ.js";import"./Hidden-bWly5PMe.js";import"./keyboard-BSbkXNQv.js";import"./getMetaValue-kpcALUvU.js";import"./FocusScope-CSR07rsd.js";import"./useEvent-yhy09s3Z.js";import"./useFocusRing-DMYPntq8.js";import"./I18nProvider-CFzOFQI9.js";import"./usePress-DMTKYoWY.js";import"./textSelection-pahAuIJv.js";import"./useControlledState-CYDoXxhW.js";import"./Link-B8Z_3_fc.js";import"./useLink-DjbWDtJO.js";import"./useHover-o6TVWPXr.js";import"./useLocalizedStringFormatter-B-k9SysJ.js";import"./Button-TT-I6jga.js";import"./Label-o5WVDWpp.js";import"./useLabel-DmJkFqqm.js";import"./useLabels-CwIOiY75.js";import"./number-CgCjwInV.js";import"./useButton-BjcXbmug.js";import"./Menu-D-acYOyR.js";import"./Autocomplete-CY4Cay2a.js";import"./useLoadMoreSentinel-DfjHkoOW.js";import"./Input-CLFXNd4k.js";import"./ListBox-CstbtlCX.js";import"./SelectionIndicator-BJLjwq9X.js";import"./Separator-IroVc6Qf.js";import"./Text-D3_y0yIJ.js";import"./useListState-Bntt1sWK.js";import"./Dialog-BnICHrVS.js";import"./Heading-BxAMMPOB.js";import"./useOverlayTriggerState-5-7jNnAA.js";import"./VisuallyHidden-CeQs1b_q.js";import"./animation-Dh_QJ25h.js";import"./SearchField-Dd2_v508.js";import"./FieldError-CuEW9hCP.js";import"./Form-C_HC_1TY.js";import"./useFormValidation-BFmE7M-X.js";import"./useTextField-DanoWX2f.js";import"./useField-4Xh7EN7I.js";import"./useFormReset-Cap0wDmy.js";import"./Virtualizer-CuZ9qiwr.js";import"./useFilter-BlK6XxJq.js";import"./getNodeText-CnNBcHYx.js";import"./BUIRoutingProvider-3MXSP5uP.js";import"./Link-NOe81OO4.js";import"./Tooltip-D4ToefRZ.js";import"./useTooltipTriggerState-DfKSR75U.js";import"./VisuallyHidden-IztxPfNg.js";import"./Tabs-BT9rNp6x.js";import"./useHasTabbableChild-C7fPXlqn.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
