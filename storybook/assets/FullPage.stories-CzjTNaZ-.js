import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-jjS6eylU.js";import{T as y}from"./TestRouter-MmKwIIlD.js";import{P as l}from"./PluginHeader-DSkUtyiY.js";import{C as p}from"./Container-96P3FHED.js";import{T as t}from"./Text-DYcT1_La.js";import{B as j}from"./BUIProvider-C9z9Znal.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DaftK5RQ.js";import"./index-DSTCsFbJ.js";import"./utils-CgYfUuxp.js";import"./useObjectRef-D2Ev3rzQ.js";import"./useCollection-D1geLDbN.js";import"./CollectionBuilder-0diN7SdR.js";import"./filterDOMProps-D8vGlrkp.js";import"./openLink-DbbFQ-i4.js";import"./Hidden-ChOPstBT.js";import"./keyboard-C0siUIgK.js";import"./getMetaValue-CDNIumLV.js";import"./FocusScope-ZdkJ2Xts.js";import"./useEvent-Dj5VW9VC.js";import"./useFocusRing-Ci208nbI.js";import"./I18nProvider-rnOrZR3I.js";import"./usePress-miOwHerq.js";import"./textSelection-D6bSn2LK.js";import"./useControlledState-BNPefBBH.js";import"./Link-CS8Zgga-.js";import"./useLink-zdYiF4-C.js";import"./useHover-CXpcPMUR.js";import"./useLocalizedStringFormatter-BzwAzKGx.js";import"./Button-Aj1toD23.js";import"./Label-Cp4PCFaA.js";import"./useLabel-B22XEMGN.js";import"./useLabels-B0nMMSsU.js";import"./number-BpJKL9Q2.js";import"./useButton-C6_Q6Etp.js";import"./Menu-BMO43kNH.js";import"./Autocomplete-B_P_x4cC.js";import"./useLoadMoreSentinel-CoDvHRbu.js";import"./Input-BeLXmAx-.js";import"./ListBox-B1OAsnRw.js";import"./SelectionIndicator-Dzt590Rd.js";import"./Separator-BzO6aV3v.js";import"./Text-JkIJn8ai.js";import"./useListState-ApYEAjPM.js";import"./Dialog-DlMS-C6g.js";import"./Heading-D5U22-sj.js";import"./useOverlayTriggerState-Dd6FZ7-V.js";import"./VisuallyHidden-jvgQhv9C.js";import"./animation-DNWrAyMu.js";import"./SearchField-BPTYBops.js";import"./FieldError-BXDDzOwG.js";import"./Form-DV-h08TX.js";import"./useFormValidation-Dln0gpNc.js";import"./useTextField-C6_wa5_y.js";import"./useField-BAWp1ItM.js";import"./useFormReset-B5Da2p3N.js";import"./Virtualizer-B65KiHZn.js";import"./useFilter-DcU-wkEb.js";import"./getNodeText-CWygd63Q.js";import"./BUIRoutingProvider-BaDUM_ik.js";import"./Link-DcODModv.js";import"./Tooltip-BuI2VGA0.js";import"./useTooltipTriggerState-0G5MszG_.js";import"./VisuallyHidden-C47xRgN0.js";import"./Tabs-DyGjvLbn.js";import"./useHasTabbableChild-DVZ2Kn84.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
