import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CRjrwID-.js";import{T as y}from"./TestRouter-C4t7lP3h.js";import{P as l}from"./PluginHeader-D3OE406J.js";import{C as p}from"./Container-BGfDmGUn.js";import{T as t}from"./Text-CDKpofP9.js";import{B as j}from"./BUIProvider-GKGmxR_w.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C34_sPrG.js";import"./index-CX9abcNl.js";import"./utils-DmQ-QJ-d.js";import"./useObjectRef-DbrC0llN.js";import"./useCollection-C5J4Lhza.js";import"./CollectionBuilder-B0lg1k_0.js";import"./filterDOMProps-CN8wdF8k.js";import"./openLink-C3dJP0L_.js";import"./Hidden-6xcQ2Fas.js";import"./keyboard-BpMEnyv5.js";import"./getMetaValue-BxwAhwpS.js";import"./FocusScope-DtQJ-rfp.js";import"./useEvent-BnsCjMZX.js";import"./useFocusRing-NMPcwY3b.js";import"./I18nProvider-BH6PJIns.js";import"./usePress-B6xFr61S.js";import"./textSelection-D9Bt0O0c.js";import"./useControlledState-DYeQ9Pdm.js";import"./Link-CNm-aA11.js";import"./useLink-BjQB_390.js";import"./useHover-CrD7AjFm.js";import"./useLocalizedStringFormatter-CJokMB1j.js";import"./Button-BIMGAQtv.js";import"./Label-B7Ys711R.js";import"./useLabel-Cilm6wZy.js";import"./useLabels-BTASKy6R.js";import"./number-avIWsyeU.js";import"./useButton-D3eYqcq2.js";import"./Menu-BsatYnts.js";import"./Autocomplete-DdtBy75r.js";import"./useLoadMoreSentinel-B_U3eWeu.js";import"./Input-BqAcegma.js";import"./ListBox-BvD9Zkh9.js";import"./SelectionIndicator-Bcln_U8L.js";import"./Separator-DkNgLydm.js";import"./Text-DIc11uZc.js";import"./useListState-4BQHxnDr.js";import"./Dialog-CrfiLhDE.js";import"./Heading-CkCcsaGo.js";import"./useOverlayTriggerState-DAUsrPTD.js";import"./VisuallyHidden-CudZ6Z7h.js";import"./animation-DjhWjxb5.js";import"./SearchField-BE_vlCkW.js";import"./FieldError-BJimYw_c.js";import"./Form-Bcddjqbw.js";import"./useFormValidation-DUNMjiiM.js";import"./useTextField-0fD1HYos.js";import"./useField-DX9HNayf.js";import"./useFormReset-D6XNO2yS.js";import"./Virtualizer-D_pxm54x.js";import"./useFilter-ApZIwVZ3.js";import"./getNodeText-6e35eyWO.js";import"./BUIRoutingProvider-CJXv1IHT.js";import"./Link-Bp2pbOhL.js";import"./Tooltip-CdICTwb-.js";import"./useTooltipTriggerState-Cd12DUHo.js";import"./VisuallyHidden-DsXbARcD.js";import"./Tabs-07k0dw1m.js";import"./useHasTabbableChild-Q60S3YuE.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
