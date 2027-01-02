import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-BNlXRYEK.js";import{T as y}from"./TestRouter-CRCLDPGa.js";import{P as l}from"./PluginHeader-DnSV2cDV.js";import{C as p}from"./Container-B3zoLEh4.js";import{T as t}from"./Text-BN6xgv4k.js";import{B as j}from"./BUIProvider-e9feyfW7.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BV-7PmTv.js";import"./index-CTeXAkpX.js";import"./utils-BOTVp6ol.js";import"./useObjectRef-DbuQ1aef.js";import"./useCollection-Bp6H06--.js";import"./CollectionBuilder-Cjsx7lmm.js";import"./filterDOMProps-B5pX-HQm.js";import"./openLink-AYZy-tfI.js";import"./Hidden-35ClmOsw.js";import"./keyboard-oAumqpxk.js";import"./getMetaValue-gTVstFQa.js";import"./FocusScope-DUmwj-N2.js";import"./useEvent-2-avWBCx.js";import"./useFocusRing-B4X02W1m.js";import"./I18nProvider-LLVvPA--.js";import"./usePress-BTvEK9jY.js";import"./textSelection-FgOZP2xL.js";import"./useControlledState-J0ffX50J.js";import"./Link-DOmIrVn0.js";import"./useLink-DQGoVzWM.js";import"./useHover-BSW-c3fk.js";import"./useLocalizedStringFormatter-DwZD-6hy.js";import"./Button-DL57RqGj.js";import"./Label-BNXZUxdo.js";import"./useLabel-Bi-1mg_K.js";import"./useLabels-D8N7RPXj.js";import"./number-CsVmoC8s.js";import"./useButton-BKYZAGsZ.js";import"./Menu-Xeqb_ut4.js";import"./Autocomplete-D8VMgQFV.js";import"./useLoadMoreSentinel-B2FY_g8D.js";import"./Input-C-FT9x8q.js";import"./ListBox-BjEvi94B.js";import"./SelectionIndicator-DJjJMVAL.js";import"./Separator-B6iGstzo.js";import"./Text-Dy6h6amc.js";import"./useListState-Dwnzm0rQ.js";import"./Dialog-C4cTZC1T.js";import"./Heading-BI-Ve7aW.js";import"./useOverlayTriggerState-Bx72qMav.js";import"./VisuallyHidden-BJH1ukzI.js";import"./animation-DJ-BFd_W.js";import"./SearchField-XGsMX3au.js";import"./FieldError-CCuDrX4O.js";import"./Form-Bm-satSB.js";import"./useFormValidation-BrMqOWF3.js";import"./useTextField-DOrpxycl.js";import"./useField-Cxc0kSbm.js";import"./useFormReset-Bo6PL0u5.js";import"./Virtualizer-Bhuj0bGz.js";import"./useFilter-bcJs708V.js";import"./getNodeText-JTHNvCK3.js";import"./BUIRoutingProvider-5mQ04luK.js";import"./Link-ClWkU-sC.js";import"./Tooltip-CkAoTLiF.js";import"./useTooltipTriggerState-ChjZqTF-.js";import"./VisuallyHidden-CHpTR8qp.js";import"./Tabs-BemmEJAF.js";import"./useHasTabbableChild-CUE4IW4j.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
