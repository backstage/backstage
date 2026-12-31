import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-szdneZM6.js";import{T as y}from"./TestRouter-BA0EXduC.js";import{P as l}from"./PluginHeader-CtrIKe8s.js";import{C as p}from"./Container-DBSKR2GH.js";import{T as t}from"./Text-WQ4ZWUaB.js";import{B as j}from"./BUIProvider-BAhmEzix.js";import"./preload-helper-PPVm8Dsz.js";import"./index-2ao5BfCM.js";import"./index-DJ_Gw8a6.js";import"./utils-C4RF0IDF.js";import"./useObjectRef-DE3N0whz.js";import"./useCollection-1PiecNDL.js";import"./CollectionBuilder-Cy6sP_kw.js";import"./filterDOMProps-BJlnOkd3.js";import"./openLink-B_YCBKfk.js";import"./Hidden-DFwQ9UX0.js";import"./keyboard-kZmoO_aD.js";import"./getMetaValue-D7IbL65h.js";import"./FocusScope-BgUpHfkk.js";import"./useEvent-CgqPwiY2.js";import"./useFocusRing-BHhgOeCh.js";import"./I18nProvider-CtnnjpJf.js";import"./usePress-B_KGYK52.js";import"./textSelection-D9cJ3HeU.js";import"./useControlledState-D3yyAaAc.js";import"./Link-CMOrEEkD.js";import"./useLink-DGz_LCg_.js";import"./useHover-DIAovsWe.js";import"./useLocalizedStringFormatter-BGf6GPwz.js";import"./Button-ClirfJh4.js";import"./Label-CndCL8qM.js";import"./useLabel-B6TXdGMb.js";import"./useLabels-x64S6SgS.js";import"./number-WZ2Tg-VC.js";import"./useButton-9_iyBvKn.js";import"./Menu-CVaj9v8_.js";import"./Autocomplete-BasfD70z.js";import"./useLoadMoreSentinel-DqvzX3PF.js";import"./Input-C9RyuZJQ.js";import"./ListBox-BzivzyoZ.js";import"./SelectionIndicator-Dz8PLQmD.js";import"./Separator-BfLeDXV1.js";import"./Text-CvBc0KHR.js";import"./useListState-Cim3rA1C.js";import"./Dialog--qIn5prd.js";import"./Heading-R0tEqU7i.js";import"./useOverlayTriggerState-BwkOyL1n.js";import"./VisuallyHidden-DuqfCDvr.js";import"./animation-VcfWqhW7.js";import"./SearchField-DaYDIx-_.js";import"./FieldError-BJwQujeb.js";import"./Form-DnqVCRvH.js";import"./useFormValidation-DWs_1SHI.js";import"./useTextField-DvffCEau.js";import"./useField-S3pBwUXN.js";import"./useFormReset-BKzhaGy-.js";import"./Virtualizer-OkI7-3Zv.js";import"./useFilter-CLq-s5xg.js";import"./getNodeText-BHtim3QU.js";import"./BUIRoutingProvider-7nLmXsd8.js";import"./Link-Bxw51pk5.js";import"./Tooltip-B7DQDc_E.js";import"./useTooltipTriggerState-DniOKFJm.js";import"./VisuallyHidden-BeEwbyf4.js";import"./Tabs-_3wwHpJS.js";import"./useHasTabbableChild-lJGCbEkR.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
