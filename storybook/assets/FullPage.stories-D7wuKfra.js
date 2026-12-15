import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CPGc5Cov.js";import{T as y}from"./TestRouter-C221dY3J.js";import{P as l}from"./PluginHeader-DIllN9Nd.js";import{C as p}from"./Container-Bza5y_Ml.js";import{T as t}from"./Text-BfAjb5WH.js";import{B as j}from"./BUIProvider-Q7WK2m_D.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CbWSMsk3.js";import"./index-C7-e1D12.js";import"./utils-CowOA-JB.js";import"./useObjectRef-C7k0GMx_.js";import"./useCollection-CsMbl-49.js";import"./CollectionBuilder-B5xMLjBC.js";import"./filterDOMProps-Biidl7th.js";import"./Hidden-EVfg7Vhi.js";import"./keyboard-DCeO5tSR.js";import"./getMetaValue-C7D8BktZ.js";import"./FocusScope-BX9tLTV1.js";import"./useEvent-05nWTenP.js";import"./useFocusRing-C4k90H3m.js";import"./I18nProvider-BGQ68X8s.js";import"./usePress-Dlg-BLqR.js";import"./textSelection-C5fT5kYh.js";import"./useControlledState-DC0w6E4y.js";import"./Link-C7XvdAz7.js";import"./useLink-BbmXbyEq.js";import"./useHover-YFf1pBw4.js";import"./useLocalizedStringFormatter-uy48gvw7.js";import"./Button-CnJIKVWN.js";import"./Label-DAKYW3Pc.js";import"./useLabel-D_gu7v2A.js";import"./useLabels-HTPtnWFp.js";import"./number-CqkbLDPU.js";import"./useButton-DtZzE1sH.js";import"./Menu-DqkKFeA4.js";import"./Autocomplete-Cteslgfz.js";import"./useLoadMoreSentinel-DIl2OrDR.js";import"./Input-OjzSNu-_.js";import"./ListBox-DuKmO68g.js";import"./SelectionIndicator-CQY3AC7Y.js";import"./Separator-B0JTLeYW.js";import"./Text-bV3UBMM0.js";import"./useListState-BYrMyHyh.js";import"./Dialog-CG5q1pwz.js";import"./Heading-D3jopeqN.js";import"./useOverlayTriggerState-eIPn88oD.js";import"./VisuallyHidden-B_PI2855.js";import"./animation-Bm_SpAgI.js";import"./SearchField-AONAKGCF.js";import"./FieldError-XE9QzkB8.js";import"./Form-DDejUdvM.js";import"./useFormValidation-CWc-f6i6.js";import"./useTextField-BpCZ_G8w.js";import"./useField-BEnLTNCl.js";import"./useFormReset-Rs1mk6r1.js";import"./Virtualizer-BqlJXUAF.js";import"./useFilter-CaN4JVgJ.js";import"./getNodeText-Bxun6oyy.js";import"./BUIRoutingProvider-C0FfIje3.js";import"./Link-91waiCJj.js";import"./Tooltip-D_iTkynv.js";import"./useTooltipTriggerState-Bf_5wIVF.js";import"./VisuallyHidden-CWFfFrco.js";import"./Tabs-BT3vIY6o.js";import"./useHasTabbableChild-DRL-RqC5.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const Oe=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Oe as __namedExportsOrder};
